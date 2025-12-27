"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { jsPDF } from 'jspdf';
import Modal from '@/components/Modal';

export default function TeacherManagePage() {
    const params = useParams();
    const router = useRouter();
    const { token, user } = useAuthStore();
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [activeTab, setActiveTab] = useState('details');

    const teacherId = params.teacherId as string;
    const orgId = params.id as string;

    // Form states
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        isActive: true,
        password: '', // Only if changing
        salary: ''
    });

    const [isAssignSubjectModalOpen, setIsAssignSubjectModalOpen] = useState(false);
    const [assignSubjectData, setAssignSubjectData] = useState<{
        organizationId: string;
        classId: string;
        subjectIds: string[];
    }>({
        organizationId: '',
        classId: '',
        subjectIds: []
    });

    const [isSubjectDropdownOpen, setIsSubjectDropdownOpen] = useState(false);

    // Fetch Teacher Details
    const { data: teacher, isLoading: teacherLoading, error: teacherError } = useQuery({
        queryKey: ['teacher', teacherId],
        queryFn: async () => {
            const response = await api.get(`/auth/users/${teacherId}`);
            return response.data.user;
        },
        enabled: !!token && !!teacherId,
    });

    // Populate form data
    useEffect(() => {
        if (teacher) {
            setFormData({
                name: teacher.name,
                email: teacher.email,
                isActive: teacher.isActive,
                password: '',
                salary: teacher.salary || ''
            });
        }
    }, [teacher]);

    // Fetch Classes (Assigned + All for assignment)
    // Actually we need all classes in Org to manage assignment
    const { data: allClasses } = useQuery({
        queryKey: ['org-classes', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/classes`);
            return response.data.classes;
        },
        enabled: !!token && !!orgId && activeTab === 'classes',
    });

    // Fetch Teacher's Assigned Subjects
    const { data: assignedSubjects, refetch: refetchSubjects } = useQuery({
        queryKey: ['teacher-subjects', teacherId],
        queryFn: async () => {
            const response = await api.get(`/classes/subjects/teacher/${teacherId}`);
            return response.data.subjects;
        },
        enabled: !!token && !!teacherId && activeTab === 'subjects',
    });


    // Mutations
    const updateTeacherMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await api.put(`/auth/users/${teacherId}`, data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teacher', teacherId] });
            showToast('Teacher details updated successfully', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to update teacher', 'error');
        }
    });

    const assignClassMutation = useMutation({
        mutationFn: async (classId: string) => {
            const response = await api.post(`/classes/${classId}/teachers`, {
                teacherIds: [teacherId]
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['org-classes', orgId] });
            showToast('Teacher assigned to class', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to assign class', 'error');
        }
    });

    // Fetch Organizations for Dropdown (Admin's organizations)
    const { data: allOrganizations } = useQuery({
        queryKey: ['admin-organizations'],
        queryFn: async () => {
            const response = await api.get('/admin/organizations');
            return response.data.organizations;
        },
        enabled: isAssignSubjectModalOpen
    });

    // Fetch Classes for Selected Organization in Modal
    const { data: modalClasses } = useQuery({
        queryKey: ['org-classes', assignSubjectData.organizationId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${assignSubjectData.organizationId}/classes`);
            return response.data.classes;
        },
        enabled: !!assignSubjectData.organizationId && isAssignSubjectModalOpen
    });

    // Fetch Subjects for Selected Class in Modal
    const { data: classSubjects } = useQuery({
        queryKey: ['class-subjects', assignSubjectData.classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${assignSubjectData.classId}/subjects`);
            return response.data.subjects;
        },
        enabled: !!assignSubjectData.classId && isAssignSubjectModalOpen,
    });

    const assignSubjectMutation = useMutation({
        mutationFn: async ({ classId, subjectIds }: { classId: string, subjectIds: string[] }) => {
            // 1. Ensure Teacher is in the Class
            const cls = allClasses?.find((c: any) => c._id === classId);
            const isTeacherInClass = cls?.teacherIds?.some((t: any) => t._id === teacherId);

            if (!isTeacherInClass) {
                // Assign teacher to class first
                await api.post(`/classes/${classId}/teachers`, { teacherIds: [teacherId] });
            }

            // 2. Assign Subjects
            const promises = subjectIds.map(subjectId =>
                api.put(`/classes/${classId}/subjects/${subjectId}`, { teacherId })
            );
            await Promise.all(promises);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teacher-subjects', teacherId] });
            queryClient.invalidateQueries({ queryKey: ['org-classes', orgId] }); // In case teacher got assigned to class
            setIsAssignSubjectModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ['teacher-subjects', teacherId] });
            queryClient.invalidateQueries({ queryKey: ['org-classes', orgId] }); // In case teacher got assigned to class
            setIsAssignSubjectModalOpen(false);
            setAssignSubjectData({ organizationId: '', classId: '', subjectIds: [] });
            showToast('Subjects assigned successfully', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to assign subjects', 'error');
        }
    });

    const unassignClassMutation = useMutation({
        mutationFn: async (classId: string) => {
            await api.delete(`/classes/${classId}/teachers/${teacherId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['org-classes', orgId] });
            showToast('Teacher removed from class', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to remove from class', 'error');
        }
    });

    // handle subject assignment?
    // Subjects are assigned per subject. We need to List ALL Subjects in Org or Class?
    // Listing ALL subjects in Org is heavy.
    // Instead, maybe allow "picking a class" then "picking a subject" to assign?
    // Or simpler: Tab "Subjects" just lists assigned subjects. To assign more, go to Class Page?
    // Task requirement: "Assign or unassign teachers from specific classes and subjects." 
    // Unassign is easy (we have the list). Assigning new ones: maybe show a "Add Subject Assignment" button -> Select Class -> Select Subject.

    // For now, let's implement Listing and Unassigning Subjects. assigning might be better done via Class Page, or simple Class->Subject selector.

    // We can implement finding subjects later if needed.

    if (teacherLoading) return <div className="p-8 text-center">Loading teacher details...</div>;
    if (teacherError) return <div className="p-8 text-center text-red-500">Error loading teacher</div>;

    const assignedClassIds = allClasses?.filter((c: any) => c.teacherIds.some((t: any) => t._id === teacherId)).map((c: any) => c._id) || [];

    return (
        <div className="w-full">
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => router.back()}
                    className="text-gray-600 hover:text-gray-900"
                >
                    ← Back
                </button>
                <h1 className="text-2xl font-bold text-gray-900">Manage Teacher: {teacher?.name}</h1>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${teacher?.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {teacher?.isActive ? 'Active' : 'Inactive'}
                </span>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="border-b border-gray-200">
                    <nav className="flex gap-6 px-6">
                        {['details', 'classes', 'subjects'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === tab
                                    ? 'border-indigo-600 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="p-6">
                    {activeTab === 'details' && (
                        <div className="max-w-xl">
                            <h2 className="text-lg font-semibold mb-4">Personal Details</h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password (Leave blank to keep current)</label>
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                        placeholder="Enter new password"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Base Salary (INR)</label>
                                    <input
                                        type="number"
                                        value={formData.salary}
                                        onChange={(e) => setFormData(prev => ({ ...prev, salary: e.target.value }))}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        placeholder="e.g. 50000"
                                    />
                                </div>
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={formData.isActive}
                                        onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${formData.isActive ? 'bg-indigo-600' : 'bg-gray-200'}`}
                                    >
                                        <span
                                            className={`${formData.isActive ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                                        />
                                    </button>
                                    <span className="text-sm font-medium text-gray-700">Account Active</span>
                                </div>
                                <div className="pt-4">
                                    <button
                                        onClick={() => updateTeacherMutation.mutate(formData)}
                                        disabled={updateTeacherMutation.isPending}
                                        className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                                    >
                                        {updateTeacherMutation.isPending ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-gray-200 mt-6">
                                <h3 className="text-md font-semibold mb-3">Documents</h3>
                                <button
                                    onClick={() => {
                                        const doc = new jsPDF();

                                        // Header
                                        doc.setFontSize(22);
                                        doc.text('OFFER LETTER', 105, 20, { align: 'center' });

                                        doc.setFontSize(12);
                                        doc.text(new Date().toLocaleDateString(), 160, 30);

                                        // Organization Details
                                        doc.setFontSize(14);
                                        doc.text(teacher?.organizationId?.name || 'Organization Name', 20, 40);

                                        // Salutation
                                        doc.setFontSize(12);
                                        doc.text(`Dear ${teacher.name},`, 20, 60);

                                        // Body
                                        const bodyText = `We are pleased to offer you the position of Teacher at ${teacher?.organizationId?.name || 'our organization'}. We believe your skills and experience will be an ideal fit for our team.

As discussed, your starting base salary will be INR ${teacher.salary ? teacher.salary.toLocaleString() : '__________'} per annum.

You will report to the Organization Administrator. We look forward to your acceptance of this offer and to a mutually beneficial relationship.

Please sign below to accept this offer.`;

                                        const splitText = doc.splitTextToSize(bodyText, 170);
                                        doc.text(splitText, 20, 70);

                                        // Signatures
                                        doc.text('__________________________', 20, 150);
                                        doc.text('Authorized Signatory', 20, 155);
                                        doc.text(user?.name || 'Admin Signature', 20, 160);

                                        doc.text('__________________________', 140, 150);
                                        doc.text('Candidate Signature', 140, 155);

                                        // Footer
                                        doc.setFontSize(10);
                                        doc.setTextColor(150);
                                        doc.text('This is a computer generated document.', 105, 280, { align: 'center' });

                                        doc.save(`Offer_Letter_${teacher.name.replace(/ /g, '_')}.pdf`);
                                        showToast('Offer letter generated', 'success');
                                    }}
                                    className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors shadow-sm"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    Generate Offer Letter
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'classes' && (
                        <div>
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-lg font-semibold">Assigned Classes</h2>
                            </div>

                            {/* Classes List */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {allClasses?.map((cls: any) => {
                                    const isAssigned = cls.teacherIds.some((t: any) => t._id === teacherId);
                                    return (
                                        <div key={cls._id} className={`border rounded-lg p-4 flex justify-between items-center ${isAssigned ? 'border-indigo-200 bg-indigo-50' : 'border-gray-200'}`}>
                                            <div>
                                                <h3 className="font-medium text-gray-900">{cls.name}</h3>
                                                <p className="text-xs text-gray-500">{cls.teacherIds.length} teachers, {cls.studentIds.length} students</p>
                                            </div>

                                            {isAssigned ? (
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Remove ${teacher.name} from ${cls.name}?`)) {
                                                            unassignClassMutation.mutate(cls._id);
                                                        }
                                                    }}
                                                    className="text-red-600 hover:text-red-800 text-sm font-medium bg-white border border-red-200 px-3 py-1 rounded"
                                                >
                                                    Remove
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => assignClassMutation.mutate(cls._id)}
                                                    className="text-indigo-600 hover:text-indigo-800 text-sm font-medium bg-white border border-indigo-200 px-3 py-1 rounded"
                                                >
                                                    Assign
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeTab === 'subjects' && (
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-lg font-semibold">Assigned Subjects</h2>
                                <button
                                    onClick={() => {
                                        setAssignSubjectData(prev => ({ ...prev, organizationId: orgId }));
                                        setIsAssignSubjectModalOpen(true);
                                    }}
                                    className="bg-indigo-600 text-white px-3 py-1.5 text-sm rounded-lg hover:bg-indigo-700 transition flex items-center gap-1"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                    Assign Subject
                                </button>
                            </div>
                            {!assignedSubjects || assignedSubjects.length === 0 ? (
                                <p className="text-gray-500">No subjects assigned directly to this teacher.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {assignedSubjects.map((subject: any) => (
                                        <div key={subject._id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition">
                                            <div className="flex justify-between items-center mb-2">
                                                <h3 className="font-semibold text-gray-900">{subject.name}</h3>
                                                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                                                    {subject.classId?.name || 'Unknown Class'}
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-3">{subject.description}</p>
                                            <div className="text-right">
                                                <a
                                                    href={`/admin/organizations/${orgId}/classes/${subject.classId?._id}/subjects/${subject._id}`}
                                                    className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                                                >
                                                    Manage Subject
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div className="mt-8 bg-blue-50 p-4 rounded-lg border border-blue-100">
                                <p className="text-sm text-blue-800">
                                    To assign more subjects, go to the active Class page or use the Manage Subject link above to change assignments.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Assign Subject Modal */}
            {isAssignSubjectModalOpen && (
                <Modal
                    isOpen={isAssignSubjectModalOpen}
                    onClose={() => setIsAssignSubjectModalOpen(false)}
                    title="Assign Subject"
                    maxWidth="max-w-lg"
                >
                    <div className="space-y-4">
                        {/* Organization Dropdown */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
                            <select
                                value={assignSubjectData.organizationId}
                                onChange={(e) => setAssignSubjectData(prev => ({ ...prev, organizationId: e.target.value, classId: '', subjectIds: [] }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="">Select Organization</option>
                                {allOrganizations?.map((org: any) => (
                                    <option key={org._id} value={org._id}>{org.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Class Dropdown */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                            <select
                                value={assignSubjectData.classId}
                                onChange={(e) => setAssignSubjectData(prev => ({ ...prev, classId: e.target.value, subjectIds: [] }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                disabled={!assignSubjectData.organizationId}
                            >
                                <option value="">Select Class</option>
                                {modalClasses?.map((cls: any) => (
                                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Subject Multi-Select */}
                        <div className="relative">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Subjects</label>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsSubjectDropdownOpen(!isSubjectDropdownOpen)}
                                    className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 flex justify-between items-center"
                                    disabled={!assignSubjectData.classId}
                                >
                                    <span className="truncate">
                                        {assignSubjectData.subjectIds.length > 0
                                            ? `${assignSubjectData.subjectIds.length} subjects selected`
                                            : "Select Subjects"}
                                    </span>
                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {isSubjectDropdownOpen && (
                                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                        {classSubjects?.length > 0 ? (
                                            classSubjects.map((subject: any) => (
                                                <label key={subject._id} className="flex items-center px-4 py-2 hover:bg-gray-50 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={assignSubjectData.subjectIds.includes(subject._id)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setAssignSubjectData(prev => ({
                                                                    ...prev,
                                                                    subjectIds: [...prev.subjectIds, subject._id]
                                                                }));
                                                            } else {
                                                                setAssignSubjectData(prev => ({
                                                                    ...prev,
                                                                    subjectIds: prev.subjectIds.filter(id => id !== subject._id)
                                                                }));
                                                            }
                                                        }}
                                                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                    />
                                                    <span className="ml-2 text-sm text-gray-900">{subject.name}</span>
                                                </label>
                                            ))
                                        ) : (
                                            <div className="px-4 py-2 text-sm text-gray-500">No subjects available</div>
                                        )}
                                    </div>
                                )}
                            </div>
                            {/* Overlay to close dropdown when clicking outside */}
                            {isSubjectDropdownOpen && (
                                <div
                                    className="fixed inset-0 z-0"
                                    onClick={() => setIsSubjectDropdownOpen(false)}
                                ></div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                type="button"
                                onClick={() => setIsAssignSubjectModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:text-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => assignSubjectMutation.mutate({ classId: assignSubjectData.classId, subjectIds: assignSubjectData.subjectIds })}
                                disabled={assignSubjectMutation.isPending || assignSubjectData.subjectIds.length === 0}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {assignSubjectMutation.isPending ? 'Assigning...' : 'Assign Subjects'}
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}
