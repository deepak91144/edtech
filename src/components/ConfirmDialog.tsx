'use client';

import { useEffect } from 'react';
import { ConfirmDialog } from '@/contexts/ToastContext';

interface ConfirmDialogProps {
    dialog: ConfirmDialog;
    onClose: () => void;
}

export default function ConfirmDialogComponent({ dialog, onClose }: ConfirmDialogProps) {
    useEffect(() => {
        // Prevent body scroll when dialog is open
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    const handleConfirm = () => {
        dialog.onConfirm();
        onClose();
    };

    const handleCancel = () => {
        if (dialog.onCancel) {
            dialog.onCancel();
        }
        onClose();
    };

    const getColorClasses = () => {
        switch (dialog.type) {
            case 'danger':
                return {
                    icon: 'bg-red-100 text-red-600',
                    button: 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
                };
            case 'warning':
                return {
                    icon: 'bg-yellow-100 text-yellow-600',
                    button: 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500'
                };
            default:
                return {
                    icon: 'bg-blue-100 text-blue-600',
                    button: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                };
        }
    };

    const colors = getColorClasses();

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Modern subtle backdrop with blur */}
            <div
                className="fixed inset-0 bg-gradient-to-br from-indigo-50/40 via-purple-50/40 to-pink-50/40 backdrop-blur-sm transition-opacity"
                onClick={handleCancel}
            ></div>

            {/* Dialog */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all animate-in fade-in zoom-in duration-200">
                    {/* Icon */}
                    <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${colors.icon} mb-4`}>
                        {dialog.type === 'danger' ? (
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                            </svg>
                        ) : dialog.type === 'warning' ? (
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                            </svg>
                        ) : (
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                            </svg>
                        )}
                    </div>

                    {/* Content */}
                    <div className="text-center">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">
                            {dialog.title}
                        </h3>
                        <p className="text-gray-600 mb-6">
                            {dialog.message}
                        </p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                        <button
                            onClick={handleCancel}
                            className="flex-1 px-4 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
                        >
                            {dialog.cancelText}
                        </button>
                        <button
                            onClick={handleConfirm}
                            className={`flex-1 px-4 py-2.5 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${colors.button}`}
                        >
                            {dialog.confirmText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
