'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import Modal from '@/components/Modal';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import {
    Select,
    MenuItem,
    Checkbox,
    ListItemText,
    OutlinedInput,
    FormControl,
    InputLabel,
    SelectChangeEvent
} from '@mui/material';

export default function ManageClassPage() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const classId = params.id as string;
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isAssignTeacherModalOpen, setIsAssignTeacherModalOpen] = useState(false);
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
    const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

    // Fetch class details
    const { data: classData, isLoading: classLoading } = useQuery({
        queryKey: ['class', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}`);
            return response.data.class;
        },
    });

    // Fetch subjects assigned to this class
    const { data: assignedSubjects, isLoading: subjectsLoading } = useQuery({
        queryKey: ['class-subjects', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}/subjects`);
            return response.data.subjects;
        },
    });

    // Fetch unassigned subjects
    const { data: unassignedSubjects } = useQuery({
        queryKey: ['unassigned-subjects'],
        queryFn: async () => {
            const response = await api.get('/admin/subjects/unassigned');
            return response.data.subjects;
        },
        enabled: isAssignModalOpen,
    });

    const assignSubjectMutation = useMutation({
        mutationFn: async (subjectIds: string[]) => {
            await api.post(`/admin/classes/${classId}/assign-subject`, { subjectIds });
        },
        onSuccess: (data: any) => {
            queryClient.invalidateQueries({ queryKey: ['class-subjects', classId] });
            queryClient.invalidateQueries({ queryKey: ['unassigned-subjects'] });
            setIsAssignModalOpen(false);
            setSelectedSubjectIds([]);

            // Show success message with any warnings
            if (data?.data?.errors && data.data.errors.length > 0) {
                toast.success(data.data.message, { duration: 4000 });
                data.data.errors.forEach((error: string) => {
                    toast.error(error, { duration: 5000 });
                });
            } else {
                toast.success('Subjects assigned successfully!');
            }
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to assign subjects');
        },
    });

    const unassignSubjectMutation = useMutation({
        mutationFn: async (subjectId: string) => {
            await api.delete(`/admin/classes/${classId}/subjects/${subjectId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class-subjects', classId] });
            queryClient.invalidateQueries({ queryKey: ['unassigned-subjects'] });
            toast.success('Subject unassigned successfully!');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to unassign subject');
        },
    });

    // Fetch available teachers
    const { data: availableTeachers } = useQuery({
        queryKey: ['available-teachers'],
        queryFn: async () => {
            const response = await api.get('/admin/teachers');
            return response.data.teachers;
        },
        enabled: isAssignTeacherModalOpen,
    });

    const assignTeacherMutation = useMutation({
        mutationFn: async (teacherIds: string[]) => {
            await api.post(`/classes/${classId}/teachers`, { teacherIds });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class', classId] });
            setIsAssignTeacherModalOpen(false);
            setSelectedTeacherIds([]);
            toast.success('Teachers assigned successfully!');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to assign teachers');
        },
    });

    const removeTeacherMutation = useMutation({
        mutationFn: async (teacherId: string) => {
            await api.delete(`/classes/${classId}/teachers/${teacherId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class', classId] });
            toast.success('Teacher removed successfully!');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to remove teacher');
        },
    });

    const handleAssignSubject = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedSubjectIds.length === 0) {
            toast.error('Please select at least one subject');
            return;
        }
        assignSubjectMutation.mutate(selectedSubjectIds);
    };

    const handleSubjectChange = (event: SelectChangeEvent<string[]>) => {
        const value = event.target.value;
        setSelectedSubjectIds(typeof value === 'string' ? value.split(',') : value);
    };

    const handleUnassign = (subjectId: string, subjectName: string) => {
        if (confirm(`Are you sure you want to unassign "${subjectName}" from this class?`)) {
            unassignSubjectMutation.mutate(subjectId);
        }
    };

    const handleAssignTeacher = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedTeacherIds.length === 0) {
            toast.error('Please select at least one teacher');
            return;
        }
        assignTeacherMutation.mutate(selectedTeacherIds);
    };

    const handleTeacherChange = (event: SelectChangeEvent<string[]>) => {
        const value = event.target.value;
        setSelectedTeacherIds(typeof value === 'string' ? value.split(',') : value);
    };

    const handleRemoveTeacher = (teacherId: string, teacherName: string) => {
        if (confirm(`Are you sure you want to remove "${teacherName}" from this class?`)) {
            removeTeacherMutation.mutate(teacherId);
        }
    };

    if (classLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="mb-8">
                <Link
                    href="/admin/classes"
                    className="text-indigo-600 hover:text-indigo-700 flex items-center gap-2 mb-4"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Classes
                </Link>
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">{classData?.name}</h1>
                        <p className="text-gray-600 mt-2">Manage class subjects and details</p>
                    </div>
                </div>
            </div>

            {/* Class Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-indigo-50 rounded-lg">
                            <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Students</p>
                            <p className="text-2xl font-bold text-gray-900">{classData?.studentIds?.length || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-green-50 rounded-lg">
                            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Teachers</p>
                            <p className="text-2xl font-bold text-gray-900">{classData?.teacherIds?.length || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-purple-50 rounded-lg">
                            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Subjects</p>
                            <p className="text-2xl font-bold text-gray-900">{assignedSubjects?.length || 0}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Subjects and Teachers Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Subjects Section */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Assigned Subjects</h2>
                        <button
                            onClick={() => setIsAssignModalOpen(true)}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Assign Subject
                        </button>
                    </div>

                    {subjectsLoading ? (
                        <div className="flex justify-center items-center h-32">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : !assignedSubjects || assignedSubjects.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">No subjects assigned</h3>
                            <p className="text-gray-600 mb-4">Assign subjects to this class to get started.</p>
                        </div>
                    ) : (
                        <div className="overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Subject Name
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {assignedSubjects.map((subject: any) => (
                                        <tr key={subject._id} className="hover:bg-gray-50 transition">
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900">{subject.name}</div>
                                                <div className="text-xs text-gray-500">{subject.description}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <button
                                                    onClick={() => handleUnassign(subject._id, subject.name)}
                                                    className="text-red-600 hover:text-red-900 transition"
                                                >
                                                    Unassign
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Teachers Section */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Assigned Teachers</h2>
                        <button
                            onClick={() => setIsAssignTeacherModalOpen(true)}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Assign Teachers
                        </button>
                    </div>

                    {!classData?.teacherIds || classData.teacherIds.length === 0 ? (
                        <div className="text-center py-12">
                            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">No teachers assigned</h3>
                            <p className="text-gray-600 mb-4">Assign teachers to this class to get started.</p>
                        </div>
                    ) : (
                        <div className="overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Teacher Name
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {classData.teacherIds.map((teacher: any) => (
                                        <tr key={teacher._id} className="hover:bg-gray-50 transition">
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900">{teacher.name}</div>
                                                <div className="text-xs text-gray-500">{teacher.email}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <button
                                                    onClick={() => handleRemoveTeacher(teacher._id, teacher.name)}
                                                    className="text-red-600 hover:text-red-900 transition"
                                                >
                                                    Remove
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Assign Subject Modal */}
            <Modal
                isOpen={isAssignModalOpen}
                onClose={() => {
                    setIsAssignModalOpen(false);
                    setSelectedSubjectIds([]);
                }}
                title="Assign Subjects to Class"
                maxWidth="max-w-md"
            >
                <form onSubmit={handleAssignSubject}>
                    <div className="mb-4">
                        <FormControl fullWidth>
                            <InputLabel id="subjects-label">Select Subjects</InputLabel>
                            <Select
                                labelId="subjects-label"
                                multiple
                                value={selectedSubjectIds}
                                onChange={handleSubjectChange}
                                input={<OutlinedInput label="Select Subjects" />}
                                MenuProps={{
                                    PaperProps: {
                                        style: {
                                            maxHeight: 400,
                                        },
                                    },
                                    style: {
                                        zIndex: 10000,
                                    },
                                }}
                                renderValue={(selected) => {
                                    const selectedNames = unassignedSubjects
                                        ?.filter((s: any) => selected.includes(s._id))
                                        .map((s: any) => s.name)
                                        .join(', ');
                                    return selectedNames || 'Select subjects';
                                }}
                                sx={{
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        borderColor: '#d1d5db',
                                    },
                                    '&:hover .MuiOutlinedInput-notchedOutline': {
                                        borderColor: '#9ca3af',
                                    },
                                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                        borderColor: '#6366f1',
                                        borderWidth: '2px',
                                    },
                                }}
                            >
                                {unassignedSubjects && unassignedSubjects.length > 0 ? (
                                    unassignedSubjects.map((subject: any) => (
                                        <MenuItem key={subject._id} value={subject._id}>
                                            <Checkbox checked={selectedSubjectIds.indexOf(subject._id) > -1} />
                                            <ListItemText
                                                primary={subject.name}
                                                secondary={subject.description}
                                            />
                                        </MenuItem>
                                    ))
                                ) : (
                                    <MenuItem disabled>
                                        <ListItemText primary="No unassigned subjects available" />
                                    </MenuItem>
                                )}
                            </Select>
                        </FormControl>
                        {unassignedSubjects && unassignedSubjects.length === 0 && (
                            <p className="text-sm text-gray-500 mt-2">
                                No unassigned subjects available. Create new subjects first.
                            </p>
                        )}
                    </div>
                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                setIsAssignModalOpen(false);
                                setSelectedSubjectIds([]);
                            }}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={assignSubjectMutation.isPending || selectedSubjectIds.length === 0}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {assignSubjectMutation.isPending ? 'Assigning...' : `Assign ${selectedSubjectIds.length > 0 ? `(${selectedSubjectIds.length})` : ''}`}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Assign Teachers Modal */}
            <Modal
                isOpen={isAssignTeacherModalOpen}
                onClose={() => {
                    setIsAssignTeacherModalOpen(false);
                    setSelectedTeacherIds([]);
                }}
                title="Assign Teachers to Class"
                maxWidth="max-w-md"
            >
                <form onSubmit={handleAssignTeacher}>
                    <div className="mb-4">
                        <FormControl fullWidth>
                            <InputLabel id="teachers-label">Select Teachers</InputLabel>
                            <Select
                                labelId="teachers-label"
                                multiple
                                value={selectedTeacherIds}
                                onChange={handleTeacherChange}
                                input={<OutlinedInput label="Select Teachers" />}
                                MenuProps={{
                                    PaperProps: {
                                        style: {
                                            maxHeight: 400,
                                        },
                                    },
                                    style: {
                                        zIndex: 10000,
                                    },
                                }}
                                renderValue={(selected) => {
                                    const selectedNames = availableTeachers
                                        ?.filter((t: any) => selected.includes(t._id))
                                        .map((t: any) => t.name)
                                        .join(', ');
                                    return selectedNames || 'Select teachers';
                                }}
                                sx={{
                                    '& .MuiOutlinedInput-notchedOutline': {
                                        borderColor: '#d1d5db',
                                    },
                                    '&:hover .MuiOutlinedInput-notchedOutline': {
                                        borderColor: '#9ca3af',
                                    },
                                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                        borderColor: '#10b981',
                                        borderWidth: '2px',
                                    },
                                }}
                            >
                                {availableTeachers && availableTeachers.length > 0 ? (
                                    availableTeachers.map((teacher: any) => (
                                        <MenuItem key={teacher._id} value={teacher._id}>
                                            <Checkbox checked={selectedTeacherIds.indexOf(teacher._id) > -1} />
                                            <ListItemText
                                                primary={teacher.name}
                                                secondary={teacher.email}
                                            />
                                        </MenuItem>
                                    ))
                                ) : (
                                    <MenuItem disabled>
                                        <ListItemText primary="No teachers available" />
                                    </MenuItem>
                                )}
                            </Select>
                        </FormControl>
                        {availableTeachers && availableTeachers.length === 0 && (
                            <p className="text-sm text-gray-500 mt-2">
                                No teachers available.
                            </p>
                        )}
                    </div>
                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                setIsAssignTeacherModalOpen(false);
                                setSelectedTeacherIds([]);
                            }}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={assignTeacherMutation.isPending || selectedTeacherIds.length === 0}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                        >
                            {assignTeacherMutation.isPending ? 'Assigning...' : `Assign ${selectedTeacherIds.length > 0 ? `(${selectedTeacherIds.length})` : ''}`}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
