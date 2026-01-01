import React from 'react';

interface CardProps {
    title: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    headerClassName?: string;
}

export function Card({ title, icon, children, className = '', headerClassName = '' }: CardProps) {
    return (
        <div className={`bg-gray-50 rounded-lg border border-gray-200 overflow-hidden ${className}`}>
            <div className={`p-4 border-b border-gray-200 bg-white ${headerClassName}`}>
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    {icon}
                    {title}
                </h2>
            </div>
            <div className="p-4">
                {children}
            </div>
        </div>
    );
}

export default Card;
