'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function StudentClasses() {
    const router = useRouter();

    const { data: classes, isLoading } = useQuery({
        queryKey: ['student-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    useEffect(() => {
        if (classes && classes.length > 0) {
            router.push(`/student/classes/${classes[0]._id}`);
        }
    }, [classes, router]);

    if (isLoading || (classes && classes.length > 0)) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading your class details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[95%] mx-auto pb-20 space-y-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">My Classes</h1>
                <p className="text-gray-600 mt-2">View your enrolled classes</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-12 text-center border border-gray-100">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No classes enrolled yet</h3>
                <p className="text-gray-600">You will see your classes here once you are enrolled by the admin</p>
            </div>
        </div>
    );
}
