import React from 'react';
import { Activity, FileText, CheckCircle, AlertTriangle, Download } from 'lucide-react';
import Button from './ui/Button';

const Result = ({ data }) => {
    // Safe access checks
    const diagnosis = data?.analysis?.diagnosis || "No diagnosis provided.";
    const summary = data?.analysis?.summary || "No summary available.";
    const treatment = data?.analysis?.treatment_plan || "No treatment plan available.";

    // Format treatment plan if it's an array for better display
    const renderList = (items) => {
        if (Array.isArray(items)) {
            return (
                <ul className="list-none space-y-3 text-slate-300">
                    {items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-teal-400 flex-shrink-0"></span>
                            <span className="leading-relaxed">{item}</span>
                        </li>
                    ))}
                </ul>
            );
        }
        return <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{items}</p>;
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">

            {/* Left Column: Image & Basic Info */}
            <div className="space-y-6">
                <div className="premium-glass p-6 rounded-[2rem] border border-white/10">
                    <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                        <div className="p-2 bg-sky-500/20 rounded-lg text-sky-400">
                            <FileText size={20} />
                        </div>
                        Analyzed Report
                    </h3>
                    <div className="rounded-2xl overflow-hidden border border-white/10 bg-black/40 shadow-inner min-h-[300px] flex items-center justify-center">
                        <img
                            src={data.previewUrl}
                            alt="Analyzed Document"
                            className="w-full h-auto object-contain max-h-[500px]"
                        />
                    </div>
                </div>
            </div>

            {/* Right Column: AI Analysis */}
            <div className="space-y-6">

                {/* Diagnosis Card */}
                <div className="premium-glass p-8 rounded-[2rem] border-l-4 border-l-teal-500 relative overflow-hidden shadow-lg shadow-teal-900/10">
                    <div className="absolute -top-6 -right-6 p-10 bg-teal-500/10 rounded-full blur-2xl"></div>
                    <div className="absolute top-6 right-6 opacity-20">
                        <Activity size={48} className="text-teal-400" />
                    </div>

                    <h3 className="text-xs font-bold text-teal-400 uppercase tracking-widest mb-3">Primary Diagnosis</h3>
                    <p className="text-3xl lg:text-4xl font-extrabold text-white leading-tight">
                        {diagnosis}
                    </p>
                </div>

                {/* Summary Card */}
                <div className="premium-glass p-8 rounded-[2rem] border border-white/10">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-3">
                        <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                            <FileText size={20} />
                        </div>
                        Clinical Summary
                    </h3>
                    <p className="text-slate-300 leading-relaxed text-lg">
                        {summary}
                    </p>
                </div>

                {/* Treatment Card */}
                <div className="premium-glass p-8 rounded-[2rem] border border-white/10">
                    <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
                            <CheckCircle size={20} />
                        </div>
                        Recommended Treatment
                    </h3>
                    <div className="bg-white/5 rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-colors">
                        {renderList(treatment)}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Result;
