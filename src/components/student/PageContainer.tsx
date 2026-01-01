import { ReactNode } from 'react';

interface PageContainerProps {
    title: string;
    description?: string;
    children: ReactNode;
    className?: string;
}

export default function PageContainer({ title, description, children, className = '' }: PageContainerProps) {
    return (
        <div>
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
                {description && <p className="text-gray-600 mt-2">{description}</p>}
            </div>

            <div className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${className}`}>
                {children}
            </div>
        </div>
    );
}
