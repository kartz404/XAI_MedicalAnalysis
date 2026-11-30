import React from 'react';

const Select = ({ label, className = "", children, ...props }) => {
    return (
        <div className={`w-full ${className}`}>
            {label && (
                <label className="block text-sm font-medium text-slate-300 mb-2 pl-1">
                    {label}
                </label>
            )}
            <div className="relative group">
                <select
                    style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.2)',
                        color: 'white',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                    className={`w-full text-sm rounded-xl focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 block p-3 transition-all duration-300 outline-none h-[50px] pl-4 cursor-pointer hover:border-white/20 appearance-none`}
                    {...props}
                >
                    {children}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none">
                    <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 20 20">
                        <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" fillRule="evenodd"></path>
                    </svg>
                </div>
            </div>
        </div>
    );
};

export default Select;
