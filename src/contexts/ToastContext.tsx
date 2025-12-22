'use client';

import { createContext, useCallback, useState, ReactNode } from 'react';

export interface Toast {
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
    duration?: number;
}

export interface ConfirmDialog {
    id: string;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel?: () => void;
    type?: 'danger' | 'warning' | 'info';
}

interface ToastContextType {
    toasts: Toast[];
    showToast: (message: string, type: Toast['type'], duration?: number) => void;
    removeToast: (id: string) => void;
    confirmDialogs: ConfirmDialog[];
    showConfirm: (options: Omit<ConfirmDialog, 'id'>) => void;
    removeConfirm: (id: string) => void;
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [confirmDialogs, setConfirmDialogs] = useState<ConfirmDialog[]>([]);

    const showToast = useCallback((message: string, type: Toast['type'], duration: number = 5000) => {
        const id = Math.random().toString(36).substring(2, 9);
        const newToast: Toast = { id, type, message, duration };
        setToasts((prev) => [...prev, newToast]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const showConfirm = useCallback((options: Omit<ConfirmDialog, 'id'>) => {
        const id = Math.random().toString(36).substring(2, 9);
        const newConfirm: ConfirmDialog = {
            id,
            ...options,
            confirmText: options.confirmText || 'Confirm',
            cancelText: options.cancelText || 'Cancel',
            type: options.type || 'info'
        };
        setConfirmDialogs((prev) => [...prev, newConfirm]);
    }, []);

    const removeConfirm = useCallback((id: string) => {
        setConfirmDialogs((prev) => prev.filter((dialog) => dialog.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ toasts, showToast, removeToast, confirmDialogs, showConfirm, removeConfirm }}>
            {children}
        </ToastContext.Provider>
    );
}
