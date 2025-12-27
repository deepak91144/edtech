'use client';

import { useState, useEffect } from 'react';
import { Loader2, CreditCard, Clock, CheckCircle } from 'lucide-react';
import api from '@/lib/api';
import { format } from 'date-fns';

interface Fee {
    _id: string;
    feeStructureId: { name: string; description: string } | null; // Can be null if populated fail/deleted
    name: string; // Denormalized name
    amount: number;
    paidAmount: number;
    status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
    dueDate: string;
}

export default function StudentFeesPage() {
    const [fees, setFees] = useState<Fee[]>([]);
    const [loading, setLoading] = useState(true);
    const [studentId, setStudentId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'due' | 'history'>('due');

    useEffect(() => {
        fetchUser();
    }, []);

    useEffect(() => {
        if (studentId) fetchFees();
    }, [studentId]);

    const fetchUser = async () => {
        try {
            const res = await api.get('/auth/me');
            // API returns { success: true, user: { id: ... } }
            const user = res.data.user;
            // Use 'id' as returned by auth.ts, or check if it returns _id. 
            // Auth.ts line 251 says 'id: user._id'.
            setStudentId(user.id || user._id);
        } catch (e) {
            console.error(e);
            setLoading(false); // Stop loading if user fetch fails
        }
    }

    const fetchFees = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/fees/student/${studentId}`);
            setFees(response.data);
        } catch (error) {
            console.error('Error fetching fees:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePayMock = async (fee: Fee) => {
        const due = fee.amount - fee.paidAmount;
        if (confirm(`Proceed to pay $${due} for ${fee.feeStructureId.name}? (Mock Payment)`)) {
            try {
                await api.post('/fees/payment', {
                    studentFeeId: fee._id,
                    amount: due,
                    paymentMethod: 'ONLINE',
                    transactionId: 'MOCK-PAY-' + Date.now(),
                    remarks: 'Student Portal Payment'
                });
                alert('Payment Successful!');
                fetchFees();
            } catch (error) {
                alert('Payment Failed');
            }
        }
    };

    if (loading) return <div className="p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

    const pendingFees = fees.filter(f => f.status !== 'PAID');
    const paidFees = fees.filter(f => f.status === 'PAID');

    return (
        <div className=" max-w-5xl mx-auto p-6 space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">My Fees</h1>
                <p className="text-muted-foreground">View and pay your outstanding fees.</p>
            </div>

            <div className="w-full">
                {/* Tabs List */}
                <div className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground mb-4 bg-gray-100">
                    <button
                        onClick={() => setActiveTab('due')}
                        className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${activeTab === 'due' ? 'bg-white text-gray-950 shadow-sm' : ''}`}
                    >
                        Due Payments ({pendingFees.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${activeTab === 'history' ? 'bg-white text-gray-950 shadow-sm' : ''}`}
                    >
                        Payment History
                    </button>
                </div>

                {/* Tabs Content */}
                {activeTab === 'due' && (
                    <div className="grid gap-4 md:grid-cols-2">
                        {pendingFees.map(fee => {
                            const balance = fee.amount - fee.paidAmount;
                            return (
                                <div key={fee._id} className="rounded-xl border border-l-4 border-l-blue-600 bg-white text-card-foreground shadow-sm">
                                    <div className="flex flex-col space-y-1.5 p-6 pb-2">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-semibold leading-none tracking-tight">{fee.name || fee.feeStructureId?.name || 'Unknown Fee'}</h3>
                                                <p className="text-sm text-muted-foreground mt-1">{fee.feeStructureId?.description}</p>
                                            </div>
                                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${fee.status === 'OVERDUE' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                                                {fee.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-6 pt-0">
                                        <div className="space-y-1 text-sm mt-4">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Due Date:</span>
                                                <span className={fee.status === 'OVERDUE' ? 'text-red-500 font-bold' : ''}>
                                                    {format(new Date(fee.dueDate), 'PP')}
                                                </span>
                                            </div>
                                            <div className="flex justify-between font-medium">
                                                <span>Total Amount:</span>
                                                <span>${fee.amount}</span>
                                            </div>
                                            {fee.paidAmount > 0 && (
                                                <div className="flex justify-between text-green-600">
                                                    <span>Already Paid:</span>
                                                    <span>-${fee.paidAmount}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between text-lg font-bold pt-2 border-t mt-2">
                                                <span>To Pay:</span>
                                                <span>${balance}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center p-6 pt-0">
                                        <button
                                            className="w-full inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                            onClick={() => handlePayMock(fee)}
                                        >
                                            <CreditCard className="mr-2 h-4 w-4" /> Pay Now
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                        {pendingFees.length === 0 && (
                            <div className="col-span-full text-center py-12 flex flex-col items-center text-muted-foreground">
                                <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                                <p>No pending fees. You are all paid up!</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="grid gap-4">
                        {paidFees.map(fee => (
                            <div key={fee._id} className="rounded-xl border bg-white text-card-foreground shadow-sm p-6">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h3 className="font-semibold text-base">{fee.name || fee.feeStructureId?.name || 'Unknown Fee'}</h3>
                                        <p className="text-xs text-muted-foreground">Paid Full Amount</p>
                                    </div>
                                    <div className="text-right">
                                        <span className="block font-bold text-lg">${fee.amount}</span>
                                        <span className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">PAID</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {paidFees.length === 0 && <p className="text-muted-foreground">No payment history available.</p>}
                    </div>
                )}
            </div>
        </div>
    );
}
