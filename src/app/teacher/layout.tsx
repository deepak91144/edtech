'use client';

import { useAuthStore } from '@/stores/authStore';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';



import MobileHeader from '@/components/MobileHeader';

export default function TeacherLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const { isAuthenticated, user } = useAuthStore();
    const [mounted, setMounted] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Check if we are on the live class page (exhaustive mode)
    // We use window.location because pathname in layout might be static or we use usePathname hook
    // But simplest is checking the route structure via pathname hook if we import it.
    // Wait, router object from next/navigation in app router doesn't have pathname property directly usually.
    // We should use usePathname.

    // No, let's use usePathname from next/navigation


    useEffect(() => {
        setMounted(true);
    }, []);

    const pathname = usePathname();
    const isLiveClassPage = pathname?.includes('/teacher/live-classes/') && pathname.split('/').length > 3;

    useEffect(() => {
        if (mounted) {
            if (!isAuthenticated) {
                router.push('/login');
            } else if (user?.role !== 'teacher') {
                // Allow students to access live class pages
                if (user?.role === 'student' && isLiveClassPage) {
                    return;
                }
                router.push('/login');
            }
        }
    }, [isAuthenticated, user, router, mounted, isLiveClassPage]);

    // Fetch unread announcement count - must be before any conditional returns
    const { data: unreadData } = useQuery({
        queryKey: ['unread-announcements-count'],
        queryFn: async () => {
            const response = await api.get('/announcements/unread-count');
            return response.data;
        },
        refetchInterval: 30000, // Refresh every 30 seconds
        enabled: isAuthenticated && user?.role === 'teacher'
    });

    // Fetch user details for organization name
    const { data: userDetails } = useQuery({
        queryKey: ['user-details-with-org'],
        queryFn: async () => {
            const response = await api.get('/auth/me');
            return response.data.user;
        },
        enabled: isAuthenticated && user?.role === 'teacher'
    });

    if (!mounted) return null;

    if (!isAuthenticated) {
        return null;
    }

    if (user?.role !== 'teacher' && !(user?.role === 'student' && isLiveClassPage)) {
        return null;
    }

    const navigation = [
        {
            name: 'Dashboard',
            href: '/teacher/dashboard',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            ),
        },
        {
            name: 'Calendar',
            href: '/teacher/calendar',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            ),
        },
        {
            name: 'Notes',
            href: '/teacher/notes',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
            ),
        },
        {
            name: 'My Students',
            href: '/teacher/students',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            ),
        },
        {
            name: 'My Classes',
            href: '/teacher/classes',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
            ),
        },
        {
            name: 'Library',
            href: '/teacher/library',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
            ),
        },
        {
            name: 'Live Classes',
            href: '/teacher/live-classes',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
            ),
        },
        {
            name: 'Announcements',
            href: '/teacher/announcements',
            badge: unreadData?.count || 0,
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                </svg>
            ),
        },
        {
            name: 'Attendance',
            href: '/teacher/attendance',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
            ),
        },
        {
            name: 'Assessments',
            href: '/teacher/assessments',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
            ),
        },
        {
            name: 'Settings',
            href: '/teacher/settings',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            ),
        },
    ];

    const orgName = userDetails?.organizationName || userDetails?.organization?.name || 'No Organization Found';


    // Moved up for auth check
    // const isLiveClassPage = pathname?.includes('/teacher/live-classes/') && pathname.split('/').length > 3; 


    if (isLiveClassPage) {
        return (
            <div className="h-screen w-full bg-black overflow-hidden relative">
                {children}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col lg:flex-row">
            <Sidebar
                title="Teacher Portal"
                titleColor="text-green-600"
                items={navigation}
                organizationName={orgName}
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />
            <div className="flex-1 flex flex-col lg:pl-72">
                <MobileHeader
                    title="Teacher Portal"
                    onMenuClick={() => setIsSidebarOpen(true)}
                />
                <main className="flex-1 p-3 lg:p-8">
                    <div className="w-full lg:max-w-[95%] mx-auto">
                        {/* Temporary Debug Info */}
                        {!userDetails?.organizationName && !userDetails?.organization?.name && (
                            <div className="mb-4 p-2 bg-red-100 text-red-700 text-xs rounded border border-red-200">
                                Debug: Organization data missing. User Details: {JSON.stringify(userDetails || 'loading')}
                            </div>
                        )}
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

// Add MobileHeader import at the top
