import React, { useState, useEffect } from 'react';
import { User, FileText, Upload as UploadIcon, Calendar, ArrowRight, ArrowLeft, HeartPulse, CheckCircle, AlertTriangle, X } from 'lucide-react';
import ChatAssistant from '../components/ChatAssistant';
import '../styles/dashboard.css';

const AnalysisPage = ({ token }) => {
    const [step, setStep] = useState(1); // 1: Questionnaire, 2: Upload, 3: Result
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // State: Patient Data
    const [patientData, setPatientData] = useState({
        name: '',
        age: '',
        gender: '',
        symptoms: '',
        history: ''
    });

    // State: Upload
    const [file, setFile] = useState(null);
    const [analysisResult, setAnalysisResult] = useState(null);

    // Effect: Fetch Profile for Autofill
    useEffect(() => {
        const fetchProfile = async () => {
            if (!token) return;

            // 1. INSTANT LOAD: Try to get from localStorage first to fix the delay
            const cachedProfile = localStorage.getItem('user_profile');
            if (cachedProfile) {
                try {
                    const data = JSON.parse(cachedProfile);
                    setPatientData(prev => ({
                        ...prev,
                        name: data.full_name || '',
                        age: data.age || '',
                        gender: data.gender || '',
                        history: data.medical_history || ''
                    }));
                } catch (e) {
                    // Ignore parse errors
                }
            }

            // 2. BACKGROUND FETCH: Get fresh data from server to keep it up to date
            try {
                const response = await fetch('http://127.0.0.1:8000/users/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();

                    // Cache it for the next time so it remains instantaneous
                    localStorage.setItem('user_profile', JSON.stringify(data));

                    setPatientData(prev => ({
                        ...prev,
                        name: data.full_name || '',
                        age: data.age || '',
                        gender: data.gender || '',
                        history: data.medical_history || ''
                    }));
                }
            } catch (error) {
                console.error("Failed to fetch profile", error);
            }
        };
        fetchProfile();
    }, [token]);

    // Handlers
    const handlePatientDataChange = (e) => {
        setPatientData({ ...patientData, [e.target.name]: e.target.value });
    };

    const handleQuestionnaireSubmit = () => {
        if (!patientData.age || !patientData.gender || !patientData.symptoms) {
            alert("Please fill in the required fields.");
            return;
        }
        setStep(2);
    };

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
            const formData = new FormData();
            formData.append("file", file);
            formData.append("symptoms", patientData.symptoms);
            formData.append("history", patientData.history);
            formData.append("age", patientData.age);
            formData.append("gender", patientData.gender);
            formData.append("report_date", new Date().toISOString().split('T')[0]);

            const response = await fetch("http://127.0.0.1:8000/analyze", {
                method: "POST",
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || "Analysis failed.");
            }

            const data = await response.json();
            setAnalysisResult({ ...data, previewUrl: URL.createObjectURL(file) });
            setStep(3);
        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setFile(null);
        setAnalysisResult(null);
        setStep(1);
        // Reset symptoms, keep age/gender if pre-filled from profile
        setPatientData(prev => ({ ...prev, symptoms: '' }));
    };

    // Render Helpers
    const renderList = (items) => {
        if (Array.isArray(items)) {
            return (
                <ul style={{ listStyle: 'none', padding: 0 }}>
                    {items.map((item, idx) => (
                        <li key={idx} style={{ marginBottom: '10px', display: 'flex', gap: '10px', alignItems: 'start', color: '#cbd5e1' }}>
                            <span style={{ marginTop: '6px', minWidth: '6px', height: '6px', borderRadius: '50%', background: '#2dd4bf' }}></span>
                            {item}
                        </li>
                    ))}
                </ul>
            );
        }
        return <p style={{ color: '#cbd5e1', whiteSpace: 'pre-wrap' }}>{items}</p>;
    };

    return (
        <div className="dashboard-container">
            <div className="page-header">
                <h1 className="page-title">New Analysis</h1>
                <p className="page-subtitle">Follow the steps to analyze a medical report.</p>
            </div>

            {/* Progress Indicators */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '40px' }}>
                <div style={{ opacity: step >= 1 ? 1 : 0.5, color: step >= 1 ? '#38bdf8' : 'white', fontWeight: 'bold' }}>1. Patient Details</div>
                <div style={{ opacity: step >= 2 ? 1 : 0.5, color: step >= 2 ? '#38bdf8' : 'white', fontWeight: 'bold' }}>2. Upload Report</div>
                <div style={{ opacity: step >= 3 ? 1 : 0.5, color: step >= 3 ? '#38bdf8' : 'white', fontWeight: 'bold' }}>3. Clinical Findings</div>
            </div>

            {/* STEP 1: Questionnaire */}
            {step === 1 && (
                <div className="form-section max-w-2xl mx-auto">
                    <div className="section-title">
                        <User size={24} className="text-sky-400" />
                        Patient Information
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div className="input-group">
                            <label className="input-label">Age</label>
                            <input
                                type="number"
                                name="age"
                                value={patientData.age}
                                onChange={handlePatientDataChange}
                                className="input-field"
                                placeholder="Years"
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label">Gender</label>
                            <select
                                name="gender"
                                value={patientData.gender}
                                onChange={handlePatientDataChange}
                                className="select-field"
                            >
                                <option value="">Select...</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Current Symptoms</label>
                        <textarea
                            name="symptoms"
                            value={patientData.symptoms}
                            onChange={handlePatientDataChange}
                            className="textarea-field"
                            placeholder="Describe symptoms..."
                        />
                    </div>

                    {/* REMOVED Relevant Medical History Field as per request */}

                    <div className="form-actions">
                        <button className="btn-primary" onClick={handleQuestionnaireSubmit}>
                            Next Step <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 2: Upload */}
            {step === 2 && (
                <div className="form-section max-w-2xl mx-auto" style={{ textAlign: 'center' }}>
                    <div className="section-title" style={{ justifyContent: 'center' }}>
                        <UploadIcon size={24} className="text-sky-400" />
                        Upload Medical Report
                    </div>

                    {!file ? (
                        <div className="upload-zone" onClick={() => document.getElementById('file-upload').click()}>
                            <UploadIcon className="upload-icon" style={{ margin: '0 auto 20px auto' }} />
                            <p className="upload-text">Click to Select File</p>
                            <p className="upload-hint">Supported: JPG, PNG, Scanned PDF</p>
                            <input
                                id="file-upload"
                                type="file"
                                style={{ display: 'none' }}
                                onChange={handleFileChange}
                                accept="image/*"
                            />
                        </div>
                    ) : (
                        <div style={{ margin: '20px 0', padding: '20px', background: 'rgba(0,0,0,0.2)', borderRadius: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                                <span style={{ color: '#cbd5e1' }}>Selected: {file.name}</span>
                                <button onClick={() => setFile(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                                    <X size={20} />
                                </button>
                            </div>
                            <img src={URL.createObjectURL(file)} alt="Preview" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '10px' }} />
                        </div>
                    )}

                    {error && (
                        <div style={{ color: '#ef4444', margin: '20px 0', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
                            {error}
                        </div>
                    )}

                    <div className="form-actions" style={{ justifyContent: 'space-between' }}>
                        <button className="btn-secondary" onClick={() => setStep(1)} disabled={loading}>
                            <ArrowLeft size={18} /> Back
                        </button>
                        <button className="btn-primary" onClick={handleAnalyze} disabled={!file || loading}>
                            {loading ? 'Analyzing...' : 'Analyze Report'} <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 3: Result */}
            {step === 3 && analysisResult && (
                <div className="animate-fadeIn">
                    <div className="result-container">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                            {/* Left: Document */}
                            <div>
                                <h3 className="section-title">Original Document</h3>
                                <img
                                    src={analysisResult.previewUrl}
                                    alt="Analyzed"
                                    style={{ width: '100%', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}
                                />
                            </div>

                            {/* Right: Analysis */}
                            <div>
                                {/* UI Honesty: AI Transparency Indicator */}
                                {analysisResult.ai_engine && (
                                    <div style={{
                                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                                        marginBottom: '20px', padding: '8px 16px',
                                        background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.1), rgba(45, 212, 191, 0.15))',
                                        border: '1px solid rgba(45, 212, 191, 0.3)',
                                        borderRadius: '20px', color: '#5eead4', fontSize: '0.85rem', fontWeight: 'bold',
                                        boxShadow: '0 0 15px rgba(45, 212, 191, 0.2)'
                                    }}>
                                        <span style={{ fontSize: '1.2rem' }}>🧠</span>
                                        Powered by: {analysisResult.ai_engine}
                                    </div>
                                )}

                                <div className="result-section">
                                    <h3 style={{ color: '#2dd4bf', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px', marginBottom: '10px' }}>Primary Diagnosis</h3>
                                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold', lineHeight: '1.2' }}>
                                        {analysisResult.analysis.diagnosis}
                                    </div>
                                </div>

                                <div className="result-section">
                                    <h3 className="section-title" style={{ fontSize: '1.2rem' }}>Clinical Summary</h3>
                                    <p style={{ color: '#cbd5e1', lineHeight: '1.8', fontSize: '1.05rem', whiteSpace: 'pre-wrap' }}>
                                        {analysisResult.analysis.summary}
                                    </p>
                                </div>


                                {/* Detailed Parameter Analysis (XAI) */}
                                {analysisResult.analysis.key_drivers && (
                                    <div className="result-section">
                                        <h3 className="section-title" style={{ fontSize: '1.2rem', color: '#facc15' }}>
                                            <span style={{ fontSize: '1.5rem', marginRight: '8px' }}>💡</span> Inference Drivers (Key Markers)
                                        </h3>
                                        <ul style={{ listStyle: 'none', padding: 0 }}>
                                            {analysisResult.analysis.key_drivers.map((driver, i) => (
                                                <li key={i} style={{ marginBottom: '8px', paddingLeft: '20px', position: 'relative', color: '#e2e8f0' }}>
                                                    <span style={{ position: 'absolute', left: 0, color: '#facc15' }}>•</span>
                                                    {driver}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {analysisResult.analysis.prediction_trend && (
                                    <div className="result-section" style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                                        <h3 className="section-title" style={{ fontSize: '1.2rem', color: '#60a5fa' }}>
                                            <span style={{ fontSize: '1.5rem', marginRight: '8px' }}>📈</span> Projective Health Trend
                                        </h3>
                                        <p style={{ color: '#bae6fd', fontSize: '1.05rem' }}>
                                            {analysisResult.analysis.prediction_trend}
                                        </p>
                                    </div>
                                )}


                                {analysisResult.analysis.detailed_parameters && analysisResult.analysis.detailed_parameters.length > 0 && (
                                    <div className="result-section">
                                        <h3 className="section-title" style={{ fontSize: '1.2rem', marginBottom: '20px' }}>
                                            <HeartPulse size={20} className="text-teal-400" /> Detailed Parameter Analysis
                                        </h3>
                                        <div className="analysis-grid">
                                            {analysisResult.analysis.detailed_parameters.map((param, idx) => (
                                                <div key={idx} className={`analysis-card status-${param.status.toLowerCase()}`}>
                                                    <div className="param-header">
                                                        <span className="param-name">{param.name}</span>
                                                        <span className={`status-badge ${param.status.toLowerCase()}`}>{param.status}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'baseline' }}>
                                                        <span className="param-value">{param.value}</span>
                                                        <span className="param-unit">{param.unit}</span>
                                                    </div>
                                                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                                                        Range: {param.range}
                                                    </div>

                                                    {/* Educational Context */}
                                                    {param.function && (
                                                        <div style={{ margin: '12px 0', padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '0.85rem', color: '#94a3b8', borderLeft: '2px solid #5eead4' }}>
                                                            <strong style={{ color: '#5eead4', display: 'block', marginBottom: '2px', fontSize: '0.75rem', textTransform: 'uppercase' }}>What is this?</strong>
                                                            {param.function}
                                                        </div>
                                                    )}

                                                    <p className="param-explanation">
                                                        {param.explanation}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="result-section">
                                    <h3 className="section-title" style={{ fontSize: '1.2rem' }}>Treatment Plan</h3>
                                    {renderList(analysisResult.analysis.treatment_plan)}
                                </div>
                            </div>
                        </div>

                        <div className="form-actions" style={{ justifyContent: 'center', marginTop: '60px' }}>
                            <button className="btn-secondary" onClick={handleReset}>
                                Analyze Another Document
                            </button>
                        </div>
                    </div>

                    {/* Comparative Analysis Section if Available */}
                    {analysisResult.comparative_analysis && analysisResult.comparative_analysis.has_history && (
                        <div className="result-container" style={{ marginTop: '40px', borderColor: '#8b5cf6' }}>
                            <div className="section-title" style={{ color: '#a78bfa' }}>
                                <HeartPulse size={24} /> Longitudinal Neural Analysis
                            </div>

                            {analysisResult.comparative_analysis.temporal_visuals && analysisResult.comparative_analysis.temporal_visuals.length > 0 ? (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
                                    {analysisResult.comparative_analysis.temporal_visuals.map((tv, i) => (
                                        <div key={i} style={{
                                            background: 'rgba(139, 92, 246, 0.1)',
                                            border: '1px solid rgba(139, 92, 246, 0.3)',
                                            borderRadius: '12px',
                                            padding: '20px'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                                <span style={{ color: '#c4b5fd', fontWeight: 'bold' }}>{tv.parameter}</span>
                                                <span style={{ fontSize: '1.5rem' }}>{tv.icon}</span>
                                            </div>
                                            <div style={{ fontSize: '2rem', color: '#fff', fontWeight: 'bold', marginBottom: '5px' }}>
                                                {tv.prediction}
                                            </div>
                                            <div style={{ color: '#a78bfa', fontSize: '0.9rem' }}>
                                                Projected to {tv.trend} {Math.abs(tv.change) > 0.1 ? `by ${Math.abs(tv.change)}%` : '(Stable)'}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p style={{ fontSize: '1.1rem', color: '#ddd' }}>
                                    {analysisResult.comparative_analysis.comparison_text}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Chat Assistant Widget (Only visible in Result View) */}
            {step === 3 && analysisResult && (
                <ChatAssistant analysisResult={analysisResult.analysis} token={token} />
            )}
        </div>
    );
};

export default AnalysisPage;
