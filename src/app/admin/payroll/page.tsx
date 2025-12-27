'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import Modal from '@/components/Modal';

export default function AdminPayroll() {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const { showToast } = useToast();

    // State
    const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
    const [isPayModalOpen, setIsPayModalOpen] = useState(false);
    const [viewHistoryTeacher, setViewHistoryTeacher] = useState<any>(null);
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [paymentForm, setPaymentForm] = useState({
        amount: '' as unknown as number, // Initialize as empty string to show placeholder
        paymentDate: new Date().toISOString().split('T')[0],
        notes: ''
    });

    // Fetch Teachers
    const { data: teachers, isLoading } = useQuery({
        queryKey: ['org-teachers', user?.organizationId],
        queryFn: async () => {
            if (!user?.organizationId) return [];
            // Assuming this endpoint returns teachers with salary info
            // If not, we might need a specific payroll-teachers endpoint
            const response = await api.get(`/organizations/${user.organizationId}/teachers`);
            return response.data.teachers;
        },
        enabled: !!user?.organizationId
    });

    // Fetch Payment History for Selected Teacher
    const { data: paymentHistory, isLoading: isHistoryLoading } = useQuery({
        queryKey: ['teacher-payroll-history', viewHistoryTeacher?._id],
        queryFn: async () => {
            if (!viewHistoryTeacher?._id) return [];
            const response = await api.get(`/teachers/${viewHistoryTeacher._id}/payroll`);
            return response.data.payrolls;
        },
        enabled: !!viewHistoryTeacher?._id && isHistoryModalOpen
    });

    // Pay Teacher Mutation
    const payTeacherMutation = useMutation({
        mutationFn: async (data: any) => {
            const date = new Date(data.paymentDate);
            const month = date.toLocaleString('default', { month: 'long', year: 'numeric' });

            const response = await api.post(`/organizations/${user?.organizationId}/payroll`, {
                teacherId: selectedTeacher._id,
                amount: data.amount,
                month: month,
                paymentDate: data.paymentDate,
                notes: data.notes
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['org-teachers'] }); // To update last payment info if we add it
            setIsPayModalOpen(false);
            setPaymentForm({
                amount: '' as unknown as number,
                paymentDate: new Date().toISOString().split('T')[0],
                notes: ''
            });
            setSelectedTeacher(null);
            showToast('Payment recorded successfully', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to record payment', 'error');
        }
    });

    const handlePayClick = (teacher: any) => {
        setSelectedTeacher(teacher);
        setPaymentForm({
            amount: teacher.salary || ('' as unknown as number),
            paymentDate: new Date().toISOString().split('T')[0],
            notes: ''
        });
        setIsPayModalOpen(true);
    };

    const handlePaymentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        payTeacherMutation.mutate(paymentForm);
    };

    const handleViewHistory = (teacher: any) => {
        setViewHistoryTeacher(teacher);
        setIsHistoryModalOpen(true);
    };

    return (
        <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Payroll Management</h1>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : (
                <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Salary</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Payment</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {teachers?.map((teacher: any) => (
                                <tr key={teacher._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-gray-900">{teacher.name}</div>
                                                <div className="text-sm text-gray-500">{teacher.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-900">
                                            {teacher.salary ? `₹${teacher.salary.toLocaleString()}` : <span className="text-gray-400">Not set</span>}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">
                                            {teacher.lastPaymentDate ? new Date(teacher.lastPaymentDate).toLocaleDateString(undefined, {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            }) : '-'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${teacher.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {teacher.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handlePayClick(teacher)}
                                                className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-3 py-1 rounded-md transition-colors"
                                            >
                                                Pay Now
                                            </button>
                                            <button
                                                onClick={() => handleViewHistory(teacher)}
                                                className="text-gray-600 hover:text-gray-900 bg-gray-50 px-3 py-1 rounded-md transition-colors"
                                            >
                                                History
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Payment Modal */}
            <Modal
                isOpen={isPayModalOpen}
                onClose={() => setIsPayModalOpen(false)}
                title={`Pay ${selectedTeacher?.name}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={handlePaymentSubmit}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
                            <input
                                type="date"
                                value={paymentForm.paymentDate}
                                onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                            <div className="relative rounded-md shadow-sm">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="text-gray-500 sm:text-sm">₹</span>
                                </div>
                                <input
                                    type="number"
                                    value={paymentForm.amount}
                                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value as unknown as number })}
                                    className="w-full pl-7 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                    min="0"
                                    placeholder="Enter amount"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                            <textarea
                                value={paymentForm.notes}
                                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                rows={3}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 mt-6">
                        <button
                            type="button"
                            onClick={() => setIsPayModalOpen(false)}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={payTeacherMutation.isPending}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                        >
                            {payTeacherMutation.isPending ? 'Processing...' : 'Confirm Payment'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* History Modal */}
            <Modal
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                title={`Payment History - ${viewHistoryTeacher?.name}`}
                maxWidth="max-w-2xl"
            >
                <div className="mt-2">
                    {isHistoryLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : !paymentHistory || paymentHistory.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            No payment history found for this teacher.
                        </div>
                    ) : (
                        <div className="overflow-hidden border border-gray-200 rounded-lg">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {paymentHistory.map((payment: any) => (
                                        <tr key={payment._id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{payment.month}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-green-600 font-semibold">₹{payment.amount.toLocaleString()}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(payment.paymentDate).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${payment.status === 'Paid' ? 'bg-green-100 text-green-800' :
                                                    payment.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {payment.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate" title={payment.notes}>
                                                {payment.notes || '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="mt-6 flex justify-end">
                        <button
                            type="button"
                            onClick={() => setIsHistoryModalOpen(false)}
                            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
