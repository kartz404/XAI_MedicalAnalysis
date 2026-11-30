import React from 'react';

const Button = ({ children, variant = "primary", className = "", ...props }) => {
  const baseStyles = "inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold rounded-xl text-sm transition-all duration-300 cursor-pointer border-none shadow-lg focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none min-h-[48px]";

  const variants = {
    primary: "bg-gradient-to-r from-sky-500 to-teal-500 text-white hover:scale-[1.02] shadow-sky-500/25 hover:shadow-sky-500/40",
    secondary: "bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 hover:text-white hover:border-white/20 shadow-black/10",
    danger: "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export default Button;
