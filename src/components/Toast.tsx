'use client';

import { useEffect } from 'react';

export interface ToastProps {
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
    onClose: (id: string) => void;
    duration?: number;
}

export default function Toast({ id, type, message, onClose, duration = 5000 }: ToastProps) {
    useEffect(() => {
        if (duration > 0) {
            const timer = setTimeout(() => {
                onClose(id);
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [id, duration, onClose]);

    const getIcon = () => {
        switch (type) {
            case 'success':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                );
            case 'error':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                );
            case 'warning':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                );
            case 'info':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
        }
    };

    const getStyles = () => {
        switch (type) {
            case 'success':
                return 'bg-gradient-to-r from-green-500 to-emerald-600 text-white border-green-400';
            case 'error':
                return 'bg-gradient-to-r from-red-500 to-rose-600 text-white border-red-400';
            case 'warning':
                return 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-amber-400';
            case 'info':
                return 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-blue-400';
        }
    };

    const getShadowStyles = () => {
        switch (type) {
            case 'success':
                return 'shadow-green-500/50';
            case 'error':
                return 'shadow-red-500/50';
            case 'warning':
                return 'shadow-amber-500/50';
            case 'info':
                return 'shadow-blue-500/50';
        }
    };

    return (
        <div
            role="alert"
            aria-live="polite"
            className={`flex items-center gap-4 px-5 py-4 rounded-xl border-2 shadow-2xl ${getShadowStyles()} min-w-[360px] max-w-md animate-slide-in backdrop-blur-sm ${getStyles()}`}
        >
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                {getIcon()}
            </div>
            <div className="flex-1">
                <p className="text-base font-semibold leading-snug">{message}</p>
            </div>
            <button
                onClick={() => onClose(id)}
                className="flex-shrink-0 text-white/80 hover:text-white transition-colors hover:bg-white/10 rounded-lg p-1"
                aria-label="Close notification"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    );
}

export function ToastContainer({ children }: { children: React.ReactNode }) {
    return (
        <div
            className="fixed top-6 right-6 z-[9999] flex flex-col gap-4 pointer-events-none"
            aria-live="polite"
            aria-atomic="false"
        >
            <div className="flex flex-col gap-4 pointer-events-auto">
                {children}
            </div>
        </div>
    );
}
