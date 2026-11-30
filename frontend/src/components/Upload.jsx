import React, { useState } from 'react';
import { Upload as UploadIcon, FileUp, X, ArrowLeft, ArrowRight } from 'lucide-react';
import Button from './ui/Button';

const Upload = ({ patientData, onAnalysisComplete, onBack, token }) => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setError(null);
    };

    const handleAnalyze = async () => {
        if (!file) {
            setError("Please select a file first.");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            // Guard against null patientData
            const pData = patientData || {};
            const reportDate = document.getElementById("report_date_input")?.value || new Date().toISOString().split('T')[0];

            console.log("DEBUG: Sending request with token:", token); // Debug log

            const formData = new FormData();
            formData.append("file", file);
            formData.append("symptoms", pData.symptoms || "None");
            formData.append("history", pData.history || "None");
            formData.append("age", pData.age || "");
            formData.append("gender", pData.gender || "");
            formData.append("report_date", reportDate);

            const response = await fetch("http://127.0.0.1:8000/analyze", {
                method: "POST",
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || "Analysis failed. Please try again.");
            }

            const data = await response.json();
            onAnalysisComplete({ ...data, previewUrl: URL.createObjectURL(file) });
        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="premium-glass max-w-2xl mx-auto text-center">
            <div className="mb-10">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500/20 to-indigo-500/20 text-sky-400 mb-6 border border-white/5 shadow-lg shadow-sky-900/20">
                    <FileUp size={36} />
                </div>
                <h2 className="text-3xl font-bold text-white mb-2">Upload Medical Report</h2>
                <p className="text-slate-400">Supported formats: JPG, PNG, PDF (Scanned Image)</p>
            </div>

            {!file ? (
                <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-white/10 rounded-3xl cursor-pointer hover:bg-white/5 hover:border-sky-500/50 transition-all duration-300 group relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-sky-900/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="flex flex-col items-center justify-center pt-5 pb-6 z-10">
                        <UploadIcon className="w-12 h-12 mb-4 text-slate-500 group-hover:text-sky-400 transition-colors transform group-hover:scale-110 duration-300" />
                        <p className="mb-2 text-lg text-slate-400"><span className="font-bold text-white">Click to upload</span> or drag and drop</p>
                        <p className="text-sm text-slate-600">High resolution recommended</p>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                </label>
            ) : (
                <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-black/20 group">
                    <button
                        onClick={() => setFile(null)}
                        className="absolute top-4 right-4 bg-black/50 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-red-500/80 transition-all z-20 backdrop-blur-md"
                    >
                        <X size={20} />
                    </button>
                    <div className="p-8 flex items-center justify-center h-64 bg-grid-pattern">
                        <img
                            src={URL.createObjectURL(file)}
                            alt="Preview"
                            className="max-h-full max-w-full object-contain rounded-lg shadow-2xl shadow-black/50"
                        />
                    </div>
                </div>
            )}

            {/* New: Date Selection for Historical Data Backfilling */}
            <div className="mt-6 text-left p-6 rounded-2xl bg-white/5 border border-white/10">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <FileUp size={18} className="text-sky-400" /> Report Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm text-slate-400 mb-1">Report Date</label>
                        <input
                            type="date"
                            name="report_date"
                            className="w-full bg-black/20 border border-white/10 p-3 rounded-xl text-white focus:border-sky-500 outline-none"
                            defaultValue={new Date().toISOString().split('T')[0]}
                            id="report_date_input"
                        />
                    </div>
                    <div className="flex items-center">
                        <p className="text-xs text-slate-500 leading-relaxed">
                            If this is an old report, please select the original date. This helps the AI build an accurate timeline of your health history.
                        </p>
                    </div>
                </div>
            </div>

            {error && <div className="error-text flex items-center justify-center gap-2 mt-4 text-center"><X size={18} /> {error}</div>}

            <div className="flex gap-4 mt-8">
                <Button
                    variant="secondary"
                    onClick={onBack}
                    className="flex-1"
                    disabled={loading}
                >
                    <ArrowLeft size={18} />
                    <span>Back</span>
                </Button>
                <Button
                    onClick={handleAnalyze}
                    disabled={loading || !file}
                    className="flex-1"
                >
                    {loading ? 'Analyzing...' : 'Analyze Report'}
                    {!loading && <ArrowRight size={18} />}
                </Button>
            </div>
        </div>
    );
};

export default Upload;
