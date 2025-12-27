'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Search, IndianRupee, Filter, CheckCircle } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';
import Modal from '@/components/Modal';

interface StudentFee {
    _id: string;
    studentId: { _id: string; name: string; email: string; className?: string };
    feeStructureId: { name: string };
    amount: number;
    paidAmount: number;
    status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
    dueDate: string;
}

export default function FeeCollectionPage() {
    const params = useParams();
    const router = useRouter();
    const organizationId = params.id as string;

    const [organizations, setOrganizations] = useState<{ _id: string; name: string }[]>([]);

    const [fees, setFees] = useState<StudentFee[]>([]);
    const [filteredFees, setFilteredFees] = useState<StudentFee[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [classFilter, setClassFilter] = useState('ALL');
    const [feeTypeFilter, setFeeTypeFilter] = useState('ALL');

    // Payment Modal
    const [selectedFee, setSelectedFee] = useState<StudentFee | null>(null);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [isPayModalOpen, setIsPayModalOpen] = useState(false);

    useEffect(() => {
        fetchFees();
        fetchOrganizations();
    }, [organizationId]);

    useEffect(() => {
        let res = fees;
        if (statusFilter !== 'ALL') {
            res = res.filter(f => f.status === statusFilter);
        }
        if (classFilter !== 'ALL') {
            res = res.filter(f => (f.studentId?.className || 'Unassigned') === classFilter);
        }
        if (feeTypeFilter !== 'ALL') {
            res = res.filter(f => f.feeStructureId?.name === feeTypeFilter);
        }
        if (search) {
            const lower = search.toLowerCase();
            res = res.filter(f =>
                f.studentId?.name.toLowerCase().includes(lower) ||
                f.studentId?.email.toLowerCase().includes(lower)
            );
        }
        setFilteredFees(res);
    }, [search, statusFilter, classFilter, feeTypeFilter, fees]);

    // Derive unique options
    const uniqueClasses = Array.from(new Set(fees.map(f => f.studentId?.className || 'Unassigned'))).sort();
    const uniqueFeeTypes = Array.from(new Set(fees.map(f => f.feeStructureId?.name))).sort();

    const fetchFees = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/fees/organization/${organizationId}`);
            setFees(response.data);
        } catch (error) {
            console.error('Error fetching fees:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchOrganizations = async () => {
        try {
            const response = await api.get('/organizations/managed');
            if (response.data.success) {
                setOrganizations(response.data.organizations);
            }
        } catch (error) {
            console.error('Error fetching organizations:', error);
        }
    };

    const handleOpenPayModal = (fee: StudentFee) => {
        setSelectedFee(fee);
        const due = fee.amount - fee.paidAmount;
        setPaymentAmount(due.toString());
        setIsPayModalOpen(true);
    };

    const submitPayment = async () => {
        if (!selectedFee) return;

        try {
            await api.post('/fees/payment', {
                studentFeeId: selectedFee._id,
                amount: Number(paymentAmount),
                paymentMethod,
                transactionId: 'MANUAL-' + Date.now(),
                remarks: 'Manual entry by Admin'
            });

            alert('Payment Recorded Successfully');
            setIsPayModalOpen(false);
            fetchFees();
        } catch (error) {
            console.error(error);
            alert('Failed to record payment');
        }
    };

    if (loading) return <Loader2 className="h-8 w-8 animate-spin" />;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Fee Collections</h1>
                    <p className="text-muted-foreground">Manage student dues and record payments.</p>
                </div>
                <div className="flex gap-2">
                    <div className="relative w-64">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                            placeholder="Search student..."
                            className="pl-8 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    {/* Organization Filter (Navigator) */}
                    <select
                        className="w-[180px] flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium"
                        value={organizationId}
                        onChange={e => router.push(`/admin/organizations/${e.target.value}/fees/payments`)}
                    >
                        {organizations.map(org => (
                            <option key={org._id} value={org._id}>{org.name}</option>
                        ))}
                    </select>
                    <select
                        className="w-[150px] flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={classFilter}
                        onChange={e => setClassFilter(e.target.value)}
                    >
                        <option value="ALL">All Classes</option>
                        {uniqueClasses.map(c => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                    <select
                        className="w-[150px] flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={feeTypeFilter}
                        onChange={e => setFeeTypeFilter(e.target.value)}
                    >
                        <option value="ALL">All Fee Types</option>
                        {uniqueFeeTypes.map(ft => (
                            <option key={ft} value={ft}>{ft}</option>
                        ))}
                    </select>
                    <select
                        className="w-[150px] flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">All Status</option>
                        <option value="PENDING">Pending</option>
                        <option value="PARTIAL">Partial</option>
                        <option value="OVERDUE">Overdue</option>
                        <option value="PAID">Paid</option>
                    </select>
                </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Student</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Class</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Fee Type</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Due Date</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Amount</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Paid</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Balance</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider text-center">Status</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredFees.map(fee => {
                                const balance = fee.amount - fee.paidAmount;
                                return (
                                    <tr key={fee._id} className="group bg-white hover:bg-gray-50/80 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                                                    {fee.studentId?.name?.charAt(0).toUpperCase() || '?'}
                                                </div>
                                                <div>
                                                    <div className="font-medium text-gray-900">{fee.studentId?.name || 'Unknown'}</div>
                                                    <div className="text-xs text-gray-500">{fee.studentId?.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">
                                                {fee.studentId?.className || 'Unassigned'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="font-medium text-gray-700">{fee.feeStructureId?.name}</span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {format(new Date(fee.dueDate), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-4 font-medium text-gray-900">₹{fee.amount.toLocaleString()}</td>
                                        <td className="px-6 py-4 font-medium text-emerald-600">₹{fee.paidAmount.toLocaleString()}</td>
                                        <td className="px-6 py-4 font-bold text-gray-900">₹{balance.toLocaleString()}</td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${fee.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' :
                                                fee.status === 'OVERDUE' ? 'bg-red-50 text-red-700 ring-red-600/20' :
                                                    fee.status === 'PARTIAL' ? 'bg-blue-50 text-blue-700 ring-blue-600/20' :
                                                        'bg-amber-50 text-amber-700 ring-amber-600/20' // PENDING
                                                }`}>
                                                {fee.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {fee.status !== 'PAID' && (
                                                <button
                                                    className="inline-flex items-center justify-center rounded-md text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 h-8 px-3 shadow-sm transition-all hover:shadow hover:-translate-y-0.5"
                                                    onClick={() => handleOpenPayModal(fee)}
                                                >
                                                    <IndianRupee className="mr-1.5 h-3 w-3" /> Pay
                                                </button>
                                            )}
                                            {fee.status === 'PAID' && (
                                                <div className="flex justify-end">
                                                    <CheckCircle className="h-5 w-5 text-emerald-500" />
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredFees.length === 0 && (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center justify-center space-y-2">
                                            <Filter className="h-8 w-8 text-gray-300" />
                                            <p>No fee records found matching your filters.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal isOpen={isPayModalOpen} onClose={() => setIsPayModalOpen(false)} title="Record Payment">
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium">Student</label>
                            <div className="font-medium mt-1">{selectedFee?.studentId?.name}</div>
                        </div>
                        <div>
                            <label className="text-sm font-medium">Fee Type</label>
                            <div className="font-medium mt-1">{selectedFee?.feeStructureId?.name}</div>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <label className="text-sm font-medium">Payment Amount (₹{selectedFee ? selectedFee.amount - selectedFee.paidAmount : 0} due)</label>
                        <input
                            type="number"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                        />
                    </div>

                    <div className="grid gap-2">
                        <label className="text-sm font-medium">Payment Method</label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                        >
                            <option value="CASH">Cash</option>
                            <option value="ONLINE">Online</option>
                            <option value="CHEQUE">Cheque</option>
                            <option value="BANK_TRANSFER">Bank Transfer</option>
                        </select>
                    </div>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                    <button
                        onClick={() => setIsPayModalOpen(false)}
                        className="inline-flex items-center justify-center rounded-md border border-input bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={submitPayment}
                        className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                        Record Payment
                    </button>
                </div>
            </Modal>
        </div>
    );
}
