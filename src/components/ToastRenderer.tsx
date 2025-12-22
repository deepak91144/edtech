'use client';

import { useToast } from '@/hooks/useToast';
import Toast, { ToastContainer } from '@/components/Toast';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function ToastRenderer() {
    const { toasts, removeToast, confirmDialogs, removeConfirm } = useToast();

    return (
        <>
            <ToastContainer>
                {toasts.map((toast) => (
                    <Toast
                        key={toast.id}
                        id={toast.id}
                        type={toast.type}
                        message={toast.message}
                        onClose={removeToast}
                        duration={toast.duration}
                    />
                ))}
            </ToastContainer>

            {confirmDialogs.map((dialog) => (
                <ConfirmDialog
                    key={dialog.id}
                    dialog={dialog}
                    onClose={() => removeConfirm(dialog.id)}
                />
            ))}
        </>
    );
}
