'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader2, Plus, IndianRupee, Wallet, AlertCircle } from 'lucide-react';
import api from '@/lib/api';

export default function FeesDashboard() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);


    // Since we are likely an org_admin here, we should get the orgId from the URL or user context
    // The URL pattern is /admin/organizations/[id]/fees.
    // We can't easily get params in a client component without props or useParams hooking if strictly nested,
    // but let's assume valid context.
    // Ideally, we'd grab it from the URL.
    // But wait, this component is at `page.tsx`.
    // `useParams` can be used.

    // Let's rely on api call finding the org or similar.
    // BUT the previous implementation hardcoded an ID for testing.
    // Let's use `useParams` to get the ID.

    const params = useParams();
    const [allFees, setAllFees] = useState([]); // Store raw fee records for stats calculation
    const organizationId = params.id as string;

    const [payments, setPayments] = useState([]);

    const [searchQuery, setSearchQuery] = useState('');
    const [methodFilter, setMethodFilter] = useState('ALL');
    const [feeNameFilter, setFeeNameFilter] = useState('ALL');

    useEffect(() => {
        fetchStats();
        fetchPayments();
    }, [organizationId]);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/fees/organization/${organizationId}`);
            setAllFees(response.data);
        } catch (error) {
            console.error('Error fetching fee stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPayments = async () => {
        try {
            const response = await api.get(`/fees/payments?organizationId=${organizationId}`);
            setPayments(response.data);
        } catch (error) {
            console.error('Error fetching payments:', error);
        }
    };

    // Derive unique fee names from BOTH expected fees and actual payments to catch everything
    const uniqueFeeNames = Array.from(new Set([
        ...allFees.map((f: any) => f.name || f.feeStructureId?.name || 'Unknown Fee'),
        ...payments.map((p: any) => p.studentFeeId?.name || p.studentFeeId?.feeStructureId?.name || 'Unknown Fee')
    ])).sort();

    // Calculate Stats dynamically based on Global Filter
    const filteredFees = allFees.filter((fee: any) => {
        if (feeNameFilter === 'ALL') return true;
        const name = fee.name || fee.feeStructureId?.name || 'Unknown Fee';
        return name === feeNameFilter;
    });

    const stats = {
        totalExpected: filteredFees.reduce((acc: number, fee: any) => acc + fee.amount, 0),
        totalCollected: filteredFees.reduce((acc: number, fee: any) => acc + fee.paidAmount, 0),
        outstanding: 0, // Calculated below
        overdueCount: filteredFees.filter((fee: any) => fee.status === 'OVERDUE').length
    };
    stats.outstanding = stats.totalExpected - stats.totalCollected;


    const filteredPayments = payments.filter((payment: any) => {
        const matchesSearch = payment.studentId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            payment.studentId?.email?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesMethod = methodFilter === 'ALL' || payment.paymentMethod === methodFilter;

        return matchesSearch && matchesMethod;
    });

    if (loading) {
        return <div className="flex h-96 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Fee Management</h1>
                    <p className="text-sm text-gray-500 mt-1">Overview of your organization's financials</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    {/* Global Fee Filter */}
                    <div className="relative min-w-[200px]">
                        <select
                            value={feeNameFilter}
                            onChange={(e) => setFeeNameFilter(e.target.value)}
                            className="block w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-3 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium shadow-sm transition-shadow hover:border-gray-400"
                        >
                            <option value="ALL">All Fee Types</option>
                            {uniqueFeeNames.map(name => (
                                <option key={name} value={name}>{name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={() => router.push('fees/structures')}
                            className="inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-4 py-2 shadow-sm hover:shadow"
                        >
                            <Plus className="mr-2 h-4 w-4" /> Manage Structures
                        </button>
                        <button
                            onClick={() => router.push('fees/payments')}
                            className="inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-10 px-4 py-2 shadow-sm"
                        >
                            Record Payment
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Total Expected - Blue/Indigo */}
                <div className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-500 to-indigo-600 p-6 text-white shadow-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-white/10"></div>
                    <div className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                        <h3 className="tracking-tight text-sm font-medium text-blue-100">Total Expected</h3>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <IndianRupee className="h-4 w-4 text-white" />
                        </div>
                    </div>
                    <div className="pt-0 relative z-10">
                        <div className="text-2xl font-bold">₹{stats.totalExpected.toLocaleString()}</div>
                        <p className="text-xs text-blue-100 mt-1">
                            {feeNameFilter === 'ALL' ? 'Total fees generated' : `Expected from ${feeNameFilter}`}
                        </p>
                    </div>
                </div>

                {/* Collected - Emerald/Green */}
                <div className="rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-500 to-green-600 p-6 text-white shadow-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-white/10"></div>
                    <div className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                        <h3 className="tracking-tight text-sm font-medium text-emerald-100">Collected</h3>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <Wallet className="h-4 w-4 text-white" />
                        </div>
                    </div>
                    <div className="pt-0 relative z-10">
                        <div className="text-2xl font-bold">₹{stats.totalCollected.toLocaleString()}</div>
                        <p className="text-xs text-emerald-100 mt-1">
                            {feeNameFilter === 'ALL' ? 'Successfully received' : `Collected for ${feeNameFilter}`}
                        </p>
                    </div>
                </div>

                {/* Outstanding - Red/Rose */}
                <div className="rounded-xl border border-red-100 bg-gradient-to-br from-red-500 to-rose-600 p-6 text-white shadow-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-white/10"></div>
                    <div className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                        <h3 className="tracking-tight text-sm font-medium text-red-100">Outstanding</h3>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-white" />
                        </div>
                    </div>
                    <div className="pt-0 relative z-10">
                        <div className="text-2xl font-bold">₹{stats.outstanding.toLocaleString()}</div>
                        <p className="text-xs text-red-100 mt-1">
                            {feeNameFilter === 'ALL' ? 'Pending collection' : `Outstanding for ${feeNameFilter}`}
                        </p>
                    </div>
                </div>

                {/* Overdue - Amber/Orange */}
                <div className="rounded-xl border border-amber-100 bg-gradient-to-br from-amber-500 to-orange-600 p-6 text-white shadow-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-white/10"></div>
                    <div className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                        <h3 className="tracking-tight text-sm font-medium text-amber-100">Overdue Records</h3>
                        <div className="p-2 bg-white/20 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-white" />
                        </div>
                    </div>
                    <div className="pt-0 relative z-10">
                        <div className="text-2xl font-bold">{stats.overdueCount}</div>
                        <p className="text-xs text-amber-100 mt-1">
                            {feeNameFilter === 'ALL' ? 'Students with overdue fees' : `Overdue for ${feeNameFilter}`}
                        </p>
                    </div>
                </div>
            </div>

            {/* Pending Fees List Link */}
            <h2 className="text-xl font-bold mt-8 text-gray-900">Recent Collections</h2>

            {/* Filters Toolbar */}
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <input
                        type="text"
                        placeholder="Search student name or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="block w-full rounded-md border border-gray-300 bg-white py-2 pl-10 pr-3 text-sm placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                    />
                </div>
                <div className="flex gap-2">
                    {/* Fee Name Filter removed from here */}

                    <select
                        value={methodFilter}
                        onChange={(e) => setMethodFilter(e.target.value)}
                        className="block rounded-md border border-gray-300 bg-white py-2 pl-3 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                    >
                        <option value="ALL">All Methods</option>
                        <option value="CASH">Cash</option>
                        <option value="ONLINE">Online</option>
                        <option value="CHEQUE">Cheque</option>
                    </select>
                </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Student</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Fee Type</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Year</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider">Method</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider text-right">Amount</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-xs uppercase tracking-wider text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredPayments.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center justify-center space-y-2">
                                            <Wallet className="h-8 w-8 text-gray-300" />
                                            <p>No records found matching your filters.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredPayments.map((payment: any) => (
                                    <tr key={payment._id} className="group bg-white hover:bg-gray-50/80 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                                                    {payment.studentId?.name?.charAt(0).toUpperCase() || '?'}
                                                </div>
                                                <div>
                                                    <div className="font-medium text-gray-900">{payment.studentId?.name || 'Unknown Student'}</div>
                                                    <div className="text-xs text-gray-500">{payment.studentId?.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="font-medium text-gray-700">
                                                {payment.studentFeeId?.name || payment.studentFeeId?.feeStructureId?.name || 'Fee'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                                                {payment.studentFeeId?.feeStructureId?.academicYear || '-'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {new Date(payment.date).toLocaleDateString(undefined, {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                                                <div className="h-1.5 w-1.5 rounded-full bg-blue-600"></div>
                                                {payment.paymentMethod}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="font-semibold text-gray-900 text-base">
                                                ${payment.amount.toLocaleString()}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${payment.status === 'SUCCESS' || payment.status === 'COMPLETED' || payment.status === 'PAID'
                                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                : payment.status === 'PENDING'
                                                    ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
                                                    : 'bg-red-50 text-red-700 ring-red-600/20'
                                                }`}>
                                                {payment.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
