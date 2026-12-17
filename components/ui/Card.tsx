import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    noPadding?: boolean;
    accentColor?: string; // Optional top border color
    interactive?: boolean;
}

export const Card: React.FC<CardProps> = ({
    children,
    className = '',
    noPadding = false,
    accentColor,
    interactive = false,
}) => {
    const interactiveClasses = interactive
        ? 'cursor-pointer group hover:shadow-lg dark:hover:border-slate-600 hover:-translate-y-0.5'
        : '';

    return (
        <div className={`bg-[#F8FAFC] dark:bg-slate-800 rounded-2xl shadow-card dark:shadow-none border border-slate-200/90 dark:border-slate-700 backdrop-blur-sm relative overflow-hidden transition-[transform,box-shadow,border-color] duration-200 ${interactiveClasses} ${noPadding ? '' : 'p-6'} ${className}`}>
            {accentColor && (
                <div className={`absolute top-0 left-0 w-full h-1.5 ${accentColor}`}></div>
            )}
            {children}
        </div>
    );
};
