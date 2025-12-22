'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

interface SidebarItem {
    name: string;
    href: string;
    icon: React.ReactNode;
    badge?: number;
}

interface SidebarProps {
    title: string;
    titleColor?: string;
    items: SidebarItem[];
    organizationName?: string;
}

export default function Sidebar({ title, titleColor = 'text-indigo-600', items, organizationName }: SidebarProps) {
    const pathname = usePathname();
    const { user, logout } = useAuthStore();

    return (
        <div className="flex h-screen flex-col justify-between border-r border-gray-200 bg-white w-72 fixed left-0 top-0 bottom-0 z-50 shadow-2xl shadow-indigo-100/50">
            <div className="px-6 py-8">
                <div className="flex items-center gap-3 mb-10 px-2">
                    <div className="h-10 w-10 min-w-[2.5rem] rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-200">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                    </div>
                    <div className="flex flex-col min-w-0">
                        <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 truncate leading-tight">
                            {title}
                        </div>
                        {organizationName && (
                            <div className="text-xs font-bold text-indigo-600 mt-0.5 truncate" title={organizationName}>
                                {organizationName}
                            </div>
                        )}
                    </div>
                </div>

                <nav aria-label="Main Nav" className="flex flex-col space-y-2">
                    {items.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`group flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 ${isActive
                                    ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                                    }`}
                            >
                                <span className={`transition-colors duration-200 ${isActive ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}`}>
                                    {item.icon}
                                </span>
                                <span>{item.name}</span>
                                {item.badge !== undefined && item.badge > 0 && (
                                    <span className="ml-auto flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full">
                                        {item.badge > 99 ? '99+' : item.badge}
                                    </span>
                                )}
                                {isActive && !item.badge && (
                                    <div className="ml-auto h-2 w-2 rounded-full bg-indigo-600"></div>
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50">
                <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm border border-gray-100">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                            {user?.name}
                        </p>
                        <p className="text-xs text-gray-500 capitalize truncate">
                            {user?.role?.replace('_', ' ')}
                        </p>
                    </div>

                    <button
                        onClick={logout}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        title="Logout"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                            />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}
