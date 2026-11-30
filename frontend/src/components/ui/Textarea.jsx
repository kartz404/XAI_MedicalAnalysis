import React from 'react';

const Textarea = ({ label, icon: Icon, className = "", ...props }) => {
    return (
        <div className={`w-full ${className}`}>
            {label && (
                <label className="block text-sm font-medium text-slate-300 mb-2 pl-1">
                    {label}
                </label>
            )}
            <div className="relative group">
                {Icon && (
                    <div className="absolute left-4 top-4 text-slate-400 group-focus-within:text-sky-400 transition-colors pointer-events-none z-10">
                        <Icon size={18} />
                    </div>
                )}
                <textarea
                    style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.2)',
                        color: 'white',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                    className={`w-full placeholder-slate-500 text-sm rounded-xl focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 block p-3 transition-all duration-300 outline-none
            hover:border-white/20
            ${Icon ? 'pl-11' : 'pl-4'}
            pt-3
          `}
                    {...props}
                />
            </div>
        </div>
    );
};

export default Textarea;
